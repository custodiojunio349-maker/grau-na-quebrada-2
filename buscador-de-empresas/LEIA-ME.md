# Buscador de Empresas

Programa que roda no seu computador, acha empresas da região sem site cadastrado no Google e organiza o contato com elas.

**Quer instalar e usar? Abra o arquivo `COMECE-AQUI.html`.** Este aqui é para quem vai mexer no código.

Esta pasta não depende do jogo que está no mesmo repositório.

## Rodar

- No Windows: dois cliques em `Iniciar.bat`.
- Em qualquer sistema: `node codigo/iniciar.mjs`. Precisa do Node.js 20 ou mais novo e de mais nada.

## Onde mexer

- `codigo/regras.mjs`: limites (10 contatos por dia, 30 consultas por dia, 900 por mês), status, textos prontos das mensagens e quando o botão de contato abre. O servidor e a tela usam este mesmo arquivo.
- `codigo/google.mjs`: as consultas à Places API (New) e as explicações dos erros.
- `codigo/guardar.mjs`: o que é gravado, onde, e as travas de consulta.
- `codigo/servidor.mjs`: o servidor local. Só atende este computador.
- `codigo/iniciar.mjs`: liga o servidor na porta 4777 e abre o navegador.
- `tela/`: a página, o visual (`estilo.css`) e o que os botões fazem (`tela.js`).
- `exemplo/empresas.json`: as empresas inventadas, no mesmo formato da resposta do Google.

## Testar

`npm test` roda tudo com um Google de mentira, sem internet e sem gastar consulta.

Os testes de tela precisam do Playwright: `npm install --no-save playwright` e depois `npx playwright install chromium`. Sem ele, eles são pulados e os outros rodam normalmente.

## Regras do Google que o código segue

- Só grava o código do lugar (place ID). Nome, categoria, endereço, telefone e site ficam na memória da página e somem quando ela fecha. Um teste confere isso.
- Mostra o logotipo oficial do Google Maps junto dos dados (`tela/google-maps.svg`, que não pode ser alterado) e os links dos termos e da privacidade no rodapé.
- É para uso próprio. Os termos proíbem publicar ou repassar os dados, montar catálogo com eles e fazer propaganda em massa.
- A chave de teste (Maps Demo Key) é só para testar. O contrato dela proíbe uso em produção.
- Pede só os campos que aparecem na tela. Telefone e site colocam a consulta na faixa "Enterprise", que tem 1.000 consultas grátis por mês em cada tipo (busca e dados de uma empresa).
- Cada consulta é contada antes de sair, e uma que falhou nunca é repetida sozinha. O dia e o mês viram à meia-noite da Califórnia, como no Google.
- A chave fica em `C:\Users\SEU-NOME\BuscadorDeEmpresas\chave-google.txt`, fora desta pasta, e nunca vai para a tela.

## Limites conhecidos

- O Google pode trocar o código de um lugar. Quando a troca aparece em "Ver nome e telefone", o histórico vai junto. Se ela aparecer primeiro numa busca, a empresa parece nova.
- O aviso de telefone repetido só funciona entre empresas que já apareceram na tela desde que a página foi aberta, porque o telefone não pode ser gravado.
- A diferença entre celular e fixo segue as regras dos números do Brasil.
- A trava de consultas conta separado em cada computador. Com uma chave que tem cartão, coloque também a cota de 32 por dia no painel do Google.

## Documentação usada (janeiro de 2027)

- [Text Search (New)](https://developers.google.com/maps/documentation/places/web-service/text-search) e [Place Details (New)](https://developers.google.com/maps/documentation/places/web-service/place-details)
- [Preços](https://developers.google.com/maps/billing-and-pricing/pricing), [faturamento e teste grátis](https://developers.google.com/maps/billing-and-pricing/billing-overview), [como controlar custos](https://developers.google.com/maps/billing-and-pricing/manage-costs) e [como ajustar a cota](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing)
- [Maps Demo Key](https://developers.google.com/maps/demo-key) e [o contrato dela](https://cloud.google.com/terms/maps-platform/demo-project-terms)
- [Regras e crédito](https://developers.google.com/maps/documentation/places/web-service/policies), [place ID](https://developers.google.com/maps/documentation/places/web-service/place-id), [termos](https://cloud.google.com/maps-platform/terms), [termos de cada serviço](https://cloud.google.com/maps-platform/terms/maps-service-terms) e [usos proibidos](https://cloud.google.com/terms/aup)
- [Link do WhatsApp com texto pronto](https://faq.whatsapp.com/5913398998672934) e [regras do WhatsApp Business](https://whatsappbusiness.com/policy/)
