# Grau na Quebrada 2

Jogo 3D de moto feito com Three.js, TypeScript e Vite. As motos foram modeladas no Blender; os outros modelos, texturas e sons são criados por código, menos o ronco das motos de 4 cilindros (Harpia, Gavião, Cardeal, Albatroz e Arara), que é gravado.

## Rodar no seu computador
1. Instale o Node.js (versão LTS) pelo site nodejs.org.
2. Abra o terminal dentro desta pasta.
3. `npm install` baixa as ferramentas do projeto. Só na primeira vez.
4. `npm run dev` liga o jogo. Aparecem dois endereços: "Local" (abra no PC) e "Network" (abra no celular, no mesmo Wi-Fi).
5. Para desligar, aperte Ctrl + C no terminal.

Outros comandos: `npm test` confere a física, o trânsito, o GPS, as motos, o dinheiro, os trabalhos, a polícia e as missões; `npm run build` gera a versão final na pasta `dist`.

## Site próprio, com online aberto pra todo mundo
- `npm run build:site` gera a versão do site na pasta `dist-site`. `npm start` liga o servidor em http://localhost:8080.
- `servidor/servidor.mjs` entrega o jogo e recebe as conexões; `servidor/salas.mjs` cuida de quem vê quem. Cabem 24 pessoas por sala; encheu, abre outra sozinho. `src/rede.ts` é o lado do jogo.
- O servidor não guarda nada de ninguém. Ele confere tudo que chega, troca apelido com palavrão por "Visitante" (lista `FEIAS`) e desliga quem manda mensagem demais.
- `render.yaml` já diz ao site render.com como ligar tudo: com esta pasta no GitHub, no Render escolha New, depois Blueprint, e aponte pro repositório.
- No site ninguém é reconhecido como dono: o Admin abre só com o código, inclusive pra você.

## Onde mexer
- `src/config/fisica.ts`: todos os números da física, com explicação ao lado. No fim fica a lista `MOTOS`, com motor, marchas e ronco de cada moto.
- `src/config/loja.ts`: preço das motos, das peças e da gasolina, e quanto valem os pontos. Quer deixar tudo mais barato? É aqui.
- `src/trabalhos.ts`: os três trabalhos (pagamento, prazo, nomes de clientes e ruas).
- `src/pontos.ts`: quanto vale cada manobra e como funciona o combo.
- `src/progresso.ts`: o salvamento automático no aparelho.
- `src/garagem.ts`: tela da garagem e da oficina. `src/vila.ts`: círculos de luz na cidade, posto e trabalhos.
- `src/celular.ts`: o celular do Nando, com a tela inicial e os doze apps. O preço do guincho está no começo do arquivo.
- `src/faccoes.ts`: as quatro facções (nome, favela, chefe, cor e vantagem), a taxa e o tempo da lavagem e quanto custa trocar de facção.
- `src/volante.ts`: direção dos carros roubados (velocidade e arrancada de cada tipo).
- `src/roubo.ts`: quanto o Parafuso paga em cada carro, preços das ferramentas do Tico e das armas do Coruja, quanto tem em cada caixinha, cofre e no banco, e quanto o Tico paga nas motos.
- `src/crime.ts`: roubo, assalto, bombas, malotes e galpão. `src/armas.ts`: armas na mão e tiros. `src/comercio.ts`: a tela dos quatro chefes de favela.
- `src/policia.ts`: a Patrulha da Vila (quando ela vê, velocidade por nível, multa e tempo pra despistar). O desenho da viatura fica em `src/mundo/cidade/viatura.ts`.
- `src/missoes.ts`: as três missões, com as falas, os prazos e os prêmios. `src/historia.ts` mostra as conversas e os personagens.
- `src/admin.ts`: o Painel do Admin. No link, ele abre sozinho pro dono da página; as outras pessoas digitam o código em Ajustes, no campo "Código do Admin", e o aparelho lembra. No `npm run dev` ele aparece sempre.
- `src/codigo.ts`: confere o código do Admin. O código não fica escrito em lugar nenhum desta pasta. Pra trocar por outro: `node ferramentas/codigo_admin.mjs NOVO-CODIGO` e depois `npm run build`. Trocou, quem usava o antigo precisa digitar o novo.
- `src/online.ts` e `src/visitas.ts`: o jogo online. O primeiro entra na sala e conta pros outros onde você está; o segundo desenha os outros jogadores, com nome e frase. A sala é do claude.ai: só entra quem tem conta e foi convidado pelo dono. No `npm run dev` dá pra testar abrindo o jogo em duas abas do mesmo navegador (deixe as duas janelas lado a lado).
- `src/tela.ts`: o que aparece na tela durante o jogo. `LIMPA` é a lista do que a tela limpa esconde. Em Ajustes, "Mexer na tela" deixa arrastar, mudar o tamanho e esconder cada botão, e o aparelho lembra.
- Pra deixar a curva mais fechada ou mais aberta, mude `curva.forca` em `src/config/fisica.ts`; `curva.alinha` é a ajuda que endireita a moto na rua.
- `ferramentas/motos/`: o desenho das 16 motos, feito no Blender. `motos.py` tem a receita de cada moto (medidas, cores, carenagem), `pecas.py` as peças que se repetem (rodas, motor, garfo, escapamento) e `base.py` as ferramentas de modelar. Mudou algo? Instale o Python e rode `pip install bpy meshoptimizer pillow`; depois, dentro da pasta, `python monta.py exporta sabia` refaz uma moto e `python monta.py exporta junta` grava tudo em `public/assets/motos`. Na primeira vez, rode `python monta.py exporta` sem nome, pra fazer todas. As motos têm o jeito das de verdade, mas nome e logotipo são inventados. O `leve.py` cria a versão com menos triângulos usada nos gráficos leves.
- `ferramentas/carros/`: o desenho dos 5 carros e da viatura, também no Blender. `carros.py` tem o formato de cada um, `ver.py` tira uma foto pra conferir e `exporta.py` grava o arquivo do jogo, com três desenhos por carro: de perto, de longe e bem de longe.
- `src/modelos/arquivos.ts` baixa e abre as motos; `garagem3d.ts` monta cada uma com a cor e as peças da oficina; `lista.ts` é gerado pelo Blender, não mexa à mão. `carga.ts` são as cargas dos trabalhos. `src/inicio.ts` liga o jogo assim que a sua moto termina de baixar.
- `src/som/motor.ts`: todos os sons (motores, carro, passos, tiros, explosão, sirene, trovão, bichos). O ronco das outras motos é criado por código.
- `src/som/musica.ts`: a rádio. No começo ficam as 3 estações e as 9 faixas, com nome, velocidade e tom; embaixo, as regras que compõem cada música e os instrumentos.
- `src/aula.ts`: a aula da primeira vez. Cada lição é uma linha.
- `src/mundo/longe.ts`: troca o que está distante por um desenho mais simples, pro jogo ficar leve.
- `src/mundo/cidade/motoqueiros.ts`: as pessoas andando de moto no trânsito. Como elas reagem ao assalto está em `src/crime.ts`.
- `src/ajustes.ts`: o que muda entre os gráficos Leve, Médio e Alto (quantos carros, gente e motos, até onde a cidade é desenhada).
- `src/som/gravado.ts`: ronco de 4 cilindros, tirado de um vídeo de moto de verdade com `ferramentas/ronco_do_video.py`. O vídeo é de outra pessoa: peça autorização antes de divulgar ou vender o jogo.
- `src/ajustes.ts`: opções do menu Ajustes (campo de visão, ajuda no grau, direção, gráficos, som, rádio).
- `src/camera.ts`: os 4 modos de câmera. No PC, a tecla F prende o mouse na câmera (F ou Esc solta).
- `src/controles.ts`: teclado e botões de toque, com o botão do disco (freio e ré, tecla Q). O botão do piloto empinando dá grau com um toque; em Ajustes, "Grau" troca entre automático (não cai), controlado (o padrão: a frente passa do ponto e o jogador segura no freio) e manual. Os números do controlado estão em `grau.controle`, em `src/config/fisica.ts`: `noPonto` menor deixa mais fácil. As setinhas viram a moto (A e D no teclado) e o botão DERRAPAR (tecla X) joga a traseira de lado; os números da derrapagem estão em `derrapa`, no `fisica.ts`. A força do freio e a velocidade da ré ficam em `disco`, no `fisica.ts`.
- `src/mapa.ts`: mapinha, mapa grande e GPS.
- `src/davi.ts`: o Davi, que encomenda motos roubadas e paga 20% do valor (a conta está em `pagaODavi`, em `src/roubo.ts`). Ele fica num beco perto da praça (letra D no mapa) e não aparece no app Missões: tem que ir até lá.
- `src/falas.ts` e `src/som/voz.ts`: o que os personagens falam fora das missões e as vozes. As gravações ficam em `public/assets/vozes`, um arquivo por personagem. Se mudar uma fala, rode `ferramentas/vozes.py` (o passo a passo está no começo do arquivo). As vozes são sintéticas, feitas com o Kokoro (licença Apache 2.0), e não imitam ninguém.
- `src/modelos/passada.ts`: tamanho do passo andando e correndo. O desenho da corrida está em `poseWalk`, em `src/modelos/pessoa.ts`.
- `src/mundo/pista.ts`: modo Pista de grau.
- `src/mundo/ceu.ts`: hora do dia, luz e chuva.
- `src/modelos/relevo.ts`: relevo (normal map), profundidade (displacement), metal (metalness map) e manchas calculadas na hora (ruído procedural). Relevo, metal e ruído ligam nos gráficos médio e alto; o displacement e o grão fino, só no alto.
- `src/modelos/contato.ts`: sombra de contato, o escurinho onde pneu, pé, poste e parede encostam no chão. Funciona em todos os gráficos.
- As quatro favelas ficam longe uma da outra e cada uma é um morro com uma rua que sobe em curva. O traçado delas (classe `Favela`) está em `src/mundo/cidade/tracado.ts`.
- `src/mundo/cidade/`: modo Cidade. `tracado.ts` tem as ruas, os lugares, as favelas, as caixinhas, as lojas com cofre e o banco, `transito.ts` os carros, semáforos e pedestres, `fachadas.ts` as paredes e placas, `cidade.ts` monta tudo, `torres.ts` os prédios altos e `bh.ts` os lugares de Belo Horizonte (Praça Sete, Mercado Central, Praça da Estação, Viaduto Santa Tereza, Parque Municipal, Praça da Liberdade, Pampulha, Mineirão, Praça do Papa e a Serra do Curral).

## Etapas
1. **Moto e física em pista vazia (pronta)**
2. **Controles de toque e câmera (pronta)**, com gráficos e pilotagem melhorados
3. **Cidade e trânsito (pronta)**, com escolha de modo na entrada: Cidade ou Pista de grau
4. **Dinheiro, trabalhos, garagem e oficina (pronta)**, com 16 motos, pontos, combo, gasolina e salvamento automático
5. **Polícia e missões (pronta)**, com o Painel do dono
6. **Som, otimização e polimento (pronta)**, com rádio, aula pra quem começa e cidade mais leve
7. **Jogo online (pronta)**, com apelido, frases, lista de jogadores e código do Admin; curvas mais fechadas e sem derrapar à toa
8. **Tela do jeito do jogador (pronta)**, limpa por padrão, com editor de botões
9. **Servidor próprio do online (pronto e no ar)**
10. **Belo Horizonte (pronta)**, mapa quase três vezes maior: a Vila Jacarandá virou um bairro e a avenida segue até o Centro, Savassi, Pampulha e Mangabeiras
