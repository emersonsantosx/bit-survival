# Dependencias entre os arquivos js/

Gerado por `node tools/dependencias.js`. So leitura: nada do jogo e alterado.

## Resumo por arquivo

"Expostas e usadas fora" = globais que outros arquivos usam. "So internas" = globais usadas apenas dentro do proprio arquivo (podem ser escondidas). "Possivelmente mortas" = definidas e nunca usadas (ou usadas uma vez so, na propria definicao).

| Arquivo | Globais | Usadas fora | So internas | Possivelmente mortas | Depende de (arquivos) | Usado por (arquivos) |
|---|---:|---:|---:|---:|---:|---:|
| 01-base | 61 | 47 | 14 | 0 | 0 | 62 |
| 02-audio | 75 | 46 | 28 | 1 | 7 | 42 |
| 03-dados | 60 | 48 | 12 | 0 | 2 | 44 |
| 04-estado | 90 | 84 | 6 | 0 | 8 | 70 |
| 05-geometria | 67 | 49 | 18 | 0 | 11 | 35 |
| 06-interiores-portas | 47 | 29 | 18 | 0 | 8 | 16 |
| 07-loot-mapa | 68 | 34 | 34 | 0 | 13 | 21 |
| 08-cidade-vilas-marcos | 57 | 28 | 28 | 1 | 12 | 33 |
| 09-milharal-geracao | 83 | 46 | 37 | 0 | 15 | 16 |
| 10-jogo-saves | 121 | 88 | 33 | 0 | 17 | 25 |
| 11-pesca-update | 49 | 14 | 35 | 0 | 17 | 27 |
| 12-crafting-multiplayer | 76 | 30 | 46 | 0 | 15 | 30 |
| 13-render-personagens | 99 | 54 | 45 | 0 | 16 | 41 |
| 14-arquitetura-luz-ambiente | 0 | 0 | 0 | 0 | 18 | 0 |
| 15-missoes-ui-controles | 107 | 24 | 83 | 0 | 11 | 18 |
| 16-orientacao | 0 | 0 | 0 | 0 | 3 | 0 |
| 17-arte-menu | 0 | 0 | 0 | 0 | 0 | 0 |
| 18-plantacao | 0 | 0 | 0 | 0 | 12 | 0 |
| 19-cerca | 0 | 0 | 0 | 0 | 10 | 0 |
| 20-piso-telhado | 0 | 0 | 0 | 0 | 9 | 0 |
| 21-frutiferas | 0 | 0 | 0 | 0 | 9 | 0 |
| 22-bau | 0 | 0 | 0 | 0 | 9 | 0 |
| 23-poco | 0 | 0 | 0 | 0 | 10 | 0 |
| 24-tronco | 0 | 0 | 0 | 0 | 9 | 0 |
| 25-icones-acoes | 0 | 0 | 0 | 0 | 2 | 0 |
| 26-clima-acabamento | 8 | 8 | 0 | 0 | 6 | 14 |
| 27-variedade-decoracao | 0 | 0 | 0 | 0 | 1 | 0 |
| 28-modo-desktop | 0 | 0 | 0 | 0 | 7 | 0 |
| 29-sala-multiplayer | 4 | 2 | 2 | 0 | 6 | 2 |
| 30-desempenho | 11 | 3 | 8 | 0 | 4 | 2 |
| 31-rastro-sangue | 0 | 0 | 0 | 0 | 4 | 0 |
| 32-passageiro | 0 | 0 | 0 | 0 | 8 | 0 |
| 33-dano-visual | 0 | 0 | 0 | 0 | 5 | 0 |
| 34-caminhos-naturais | 16 | 8 | 8 | 0 | 2 | 5 |
| 35-veiculo-agua | 6 | 4 | 2 | 0 | 4 | 1 |
| 36-posto-vigia | 0 | 0 | 0 | 0 | 10 | 0 |
| 37-interiores-lojas | 0 | 0 | 0 | 0 | 6 | 0 |
| 38-interiores-casas | 0 | 0 | 0 | 0 | 5 | 0 |
| 39-interiores-genericos | 0 | 0 | 0 | 0 | 2 | 0 |
| 40-gore | 0 | 0 | 0 | 0 | 6 | 0 |
| 41-gore-final | 0 | 0 | 0 | 0 | 6 | 0 |
| 42-posicionar | 0 | 0 | 0 | 0 | 12 | 0 |
| 43-novidades | 0 | 0 | 0 | 0 | 1 | 0 |
| 44-versao | 0 | 0 | 0 | 0 | 4 | 0 |
| 45-fantasma | 13 | 2 | 11 | 0 | 4 | 2 |
| 46-fantasma-susto | 0 | 0 | 0 | 0 | 5 | 0 |
| 47-fantasma-mecanica | 51 | 4 | 47 | 0 | 8 | 5 |
| 48-progressao | 0 | 0 | 0 | 0 | 7 | 0 |
| 49-veiculo-34 | 0 | 0 | 0 | 0 | 5 | 0 |
| 50-objetos-34 | 0 | 0 | 0 | 0 | 1 | 0 |
| 51-moveis-34 | 0 | 0 | 0 | 0 | 4 | 0 |
| 52-cidade-lotes | 0 | 0 | 0 | 0 | 3 | 0 |
| 53-animais-34 | 0 | 0 | 0 | 0 | 2 | 0 |
| 54-backup | 8 | 0 | 8 | 0 | 4 | 0 |
| 55-privacidade | 0 | 0 | 0 | 0 | 1 | 0 |
| 56-fogo | 5 | 4 | 1 | 0 | 3 | 3 |
| 57-sons-vivos | 60 | 12 | 48 | 0 | 5 | 6 |
| 58-radio | 38 | 3 | 35 | 0 | 4 | 2 |
| 59-voz | 47 | 7 | 38 | 2 | 5 | 2 |
| 60-voz-rede | 0 | 0 | 0 | 0 | 10 | 0 |
| 61-igreja-delegacia | 0 | 0 | 0 | 0 | 9 | 0 |
| 62-pracas | 1 | 0 | 1 | 0 | 4 | 0 |
| 63-sons-carinho | 5 | 1 | 4 | 0 | 1 | 2 |
| 64-neve-cidade-fases | 0 | 0 | 0 | 0 | 3 | 0 |
| 65-lua-de-sangue | 0 | 0 | 0 | 0 | 10 | 0 |
| 66-estatuas | 0 | 0 | 0 | 0 | 0 | 0 |
| 67-sons-lua | 5 | 0 | 5 | 0 | 1 | 0 |
| 68-cidade-rua | 0 | 0 | 0 | 0 | 3 | 0 |
| 69-estruturas-34 | 0 | 0 | 0 | 0 | 3 | 0 |
| 70-abertura-emery | 0 | 0 | 0 | 0 | 1 | 0 |
| 71-defesa-base | 0 | 0 | 0 | 0 | 9 | 0 |
| 72-interacao | 0 | 0 | 0 | 0 | 7 | 0 |
| 73-pong | 0 | 0 | 0 | 0 | 3 | 0 |
| 74-checkers | 0 | 0 | 0 | 0 | 2 | 0 |
| 75-computador | 0 | 0 | 0 | 0 | 2 | 0 |
| 76-breakout | 0 | 0 | 0 | 0 | 0 | 0 |
| 77-tetris | 0 | 0 | 0 | 0 | 0 | 0 |
| 78-invaders | 0 | 0 | 0 | 0 | 0 | 0 |
| 79-corrida | 0 | 0 | 0 | 0 | 0 | 0 |
| 80-travessia | 0 | 0 | 0 | 0 | 0 | 0 |
| 81-placas-estatuas | 0 | 0 | 0 | 0 | 4 | 0 |
| 82-escola | 0 | 0 | 0 | 0 | 9 | 0 |
| 83-mercado | 0 | 0 | 0 | 0 | 9 | 0 |
| 84-hospital | 0 | 0 | 0 | 0 | 8 | 0 |
| 85-bombeiros | 0 | 0 | 0 | 0 | 8 | 0 |
| 86-biblioteca | 0 | 0 | 0 | 0 | 8 | 0 |
| 87-armas-na-mao | 0 | 0 | 0 | 0 | 2 | 0 |
| 88-ondas | 0 | 0 | 0 | 0 | 6 | 0 |
| 89-bairros | 0 | 0 | 0 | 0 | 1 | 0 |

## Matriz: quantos usos cada arquivo (linha) faz de globais de outro (coluna)

| de \ para | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48 | 49 | 50 | 51 | 52 | 53 | 54 | 55 | 56 | 57 | 58 | 59 | 60 | 61 | 62 | 63 | 64 | 65 | 66 | 67 | 68 | 69 | 70 | 71 | 72 | 73 | 74 | 75 | 76 | 77 | 78 | 79 | 80 | 81 | 82 | 83 | 84 | 85 | 86 | 87 | 88 | 89 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 01-base | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 02-audio | 28 | . | 3 | 40 | 4 |  |  | 2 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 03-dados | 2 |  | . | 34 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 04-estado | 25 | 1 | 3 | . |  |  | 1 |  |  | 3 |  | 3 |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 05-geometria | 126 | 11 | 30 | 167 | . | 6 |  | 7 | 11 |  | 4 | 1 | 11 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 06-interiores-portas | 42 | 11 | 7 | 38 | 1 | . |  |  |  |  |  | 1 | 30 |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 07-loot-mapa | 142 | 3 | 30 | 139 | 3 | 10 | . | 14 | 22 | 2 | 5 | 4 | 5 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 08-cidade-vilas-marcos | 136 | 3 | 20 | 143 | 23 |  | 3 | . | 5 |  | 3 | 3 | 27 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 09-milharal-geracao | 217 | 12 | 97 | 317 | 52 |  | 1 | 44 | . | 3 | 3 | 8 | 125 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 10-jogo-saves | 98 | 53 | 62 | 781 | 26 | 3 | 12 | 12 | 16 | . | 83 | 30 | 10 |  | 20 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 5 | 2 |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 11-pesca-update | 285 | 40 | 89 | 989 | 74 | 2 | 3 | 6 | 27 | 70 | . | 14 | 12 |  | 5 |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  | 2 | 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 12-crafting-multiplayer | 62 | 30 | 33 | 732 | 9 | 1 | 11 | 7 | 13 | 51 | 34 | . | 9 |  | 10 |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 7 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 13-render-personagens | 253 | 25 | 24 | 232 | 16 | 21 | 2 | 1 | 2 | 2 | 7 | 2 | . |  | 1 |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 14-arquitetura-luz-ambiente | 725 | 13 | 25 | 357 | 14 |  | 10 | 9 | 22 | 10 | 6 | 1 | 156 | . |  |  |  |  |  |  |  |  |  |  |  | 5 |  |  |  | 2 |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  | 2 |  | 1 |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 15-missoes-ui-controles | 186 | 69 | 28 | 287 |  |  | 17 |  |  | 69 | 12 | 25 | 6 |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 16-orientacao | 2 |  |  | 5 |  |  |  |  |  |  |  |  |  |  | 2 | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 17-arte-menu |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 18-plantacao | 47 | 6 | 23 | 77 | 16 |  |  | 13 | 1 | 1 | 7 | 3 | 147 |  | 1 |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 19-cerca | 64 | 21 | 5 | 154 | 12 |  |  | 4 |  | 5 | 8 | 8 | 35 |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 20-piso-telhado | 42 | 3 | 6 | 37 | 6 |  |  | 1 |  |  | 2 | 2 | 30 |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 21-frutiferas | 17 | 1 | 7 | 25 | 2 |  |  |  |  |  | 2 | 3 | 13 |  | 1 |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 22-bau | 21 | 14 | 11 | 80 | 12 |  |  | 1 |  | 3 | 9 | 6 |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 23-poco | 11 | 3 | 4 | 48 | 13 |  |  | 2 |  | 1 | 6 | 2 |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 24-tronco | 16 | 5 | 4 | 101 | 15 |  |  | 1 |  | 1 | 6 | 2 |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 25-icones-acoes |  |  | 23 |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 26-clima-acabamento | 29 |  | 9 | 35 | 4 |  |  | 3 |  |  |  |  | 14 |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 27-variedade-decoracao | 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 28-modo-desktop | 50 | 2 |  | 41 |  |  | 2 |  |  | 7 | 2 |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 29-sala-multiplayer | 15 | 5 |  | 41 |  |  | 1 |  |  |  |  | 11 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 30-desempenho | 4 |  | 14 | 3 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 31-rastro-sangue | 7 |  |  | 17 | 5 |  |  |  |  |  |  |  | 13 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 32-passageiro | 8 | 4 |  | 40 |  |  | 1 |  |  | 4 | 5 | 7 | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 33-dano-visual | 1 |  |  | 5 |  |  |  | 1 |  |  |  | 1 | 19 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 34-caminhos-naturais |  |  | 4 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 35-veiculo-agua | 24 |  |  | 7 | 7 |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 36-posto-vigia | 44 | 3 | 2 | 76 | 5 |  | 1 |  | 9 | 3 | 2 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 37-interiores-lojas | 7 |  | 2 | 9 |  | 98 |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 38-interiores-casas | 6 |  |  | 9 |  | 20 |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 39-interiores-genericos |  |  |  | 1 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 40-gore | 23 |  | 2 | 12 | 8 |  |  |  | 6 |  |  |  | 12 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 41-gore-final | 17 | 19 |  | 29 | 3 |  |  |  | 3 |  |  |  | 9 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 42-posicionar | 38 | 5 | 2 | 76 | 10 |  | 1 | 1 |  | 4 | 5 | 6 | 2 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 43-novidades |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 44-versao |  |  |  | 3 |  |  |  |  |  |  | 1 | 1 |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 45-fantasma | 23 |  |  | 6 |  |  |  |  |  |  |  |  | 172 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  | 9 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 46-fantasma-susto | 2 | 15 |  | 21 |  |  | 2 |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 47-fantasma-mecanica | 31 | 25 |  | 83 | 3 | 4 |  |  |  | 2 |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 48-progressao |  | 1 | 13 | 40 |  |  |  |  |  | 3 | 2 | 1 |  |  | 5 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 49-veiculo-34 | 13 |  |  | 2 |  |  |  | 4 |  |  |  |  | 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 50-objetos-34 | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 51-moveis-34 | 10 |  |  | 9 |  |  |  |  |  |  |  |  | 9 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 52-cidade-lotes | 33 |  |  | 14 |  |  |  | 16 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 53-animais-34 | 15 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 54-backup | 5 | 2 |  | 3 |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 55-privacidade |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 56-fogo | 19 |  |  | 2 |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 57-sons-vivos |  | 203 |  | 22 | 4 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 58-radio |  | 5 | 7 | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 59-voz |  | 8 | 5 | 6 |  |  |  |  |  |  | 1 |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 60-voz-rede | 3 | 20 | 3 | 38 | 1 |  | 2 |  |  | 1 |  | 7 | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 18 | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 61-igreja-delegacia | 17 |  | 6 | 20 | 2 | 72 |  | 1 | 4 |  |  |  | 16 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 62-pracas | 16 |  |  | 14 |  |  |  | 6 |  |  |  |  | 49 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 63-sons-carinho |  | 11 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 64-neve-cidade-fases | 4 |  | 8 | 7 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 65-lua-de-sangue | 5 | 5 | 7 | 41 | 2 |  |  |  | 2 | 4 | 1 | 2 |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 66-estatuas |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 67-sons-lua |  | 12 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 68-cidade-rua |  |  |  | 8 | 2 |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 69-estruturas-34 | 19 |  |  | 1 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 70-abertura-emery |  | 19 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 71-defesa-base | 46 | 10 | 4 | 135 | 13 |  |  | 1 |  | 3 | 8 | 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 72-interacao | 6 | 3 |  | 121 | 6 |  |  |  |  | 3 | 7 |  | 7 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 73-pong |  | 2 |  | 12 |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 74-checkers |  |  |  | 12 |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 75-computador |  |  |  | 12 |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 76-breakout |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 77-tetris |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |
| 78-invaders |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |
| 79-corrida |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |
| 80-travessia |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |
| 81-placas-estatuas |  |  | 10 | 18 | 2 |  |  | 10 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |
| 82-escola | 7 |  | 7 | 12 |  | 38 | 1 | 3 |  |  | 1 |  | 5 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |
| 83-mercado | 4 |  | 1 | 14 | 2 | 23 | 1 | 4 |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |
| 84-hospital | 7 |  | 1 | 13 |  | 40 | 1 | 4 |  |  |  |  | 20 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |
| 85-bombeiros | 6 |  | 1 | 13 |  | 37 | 1 | 2 |  |  |  |  | 16 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |
| 86-biblioteca | 6 |  | 1 | 10 |  | 39 | 1 | 3 |  |  |  |  | 14 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |
| 87-armas-na-mao | 4 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |
| 88-ondas |  |  | 2 | 13 | 4 |  |  | 1 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |
| 89-bairros | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |

(colunas = os dois primeiros digitos do nome do arquivo)

## Globais usadas por 4 ou mais arquivos (o "miolo" compartilhado: mexer nelas e a parte arriscada)

| Nome | Tipo | Definida em | Usada em N arquivos | Usos |
|---|---|---|---:|---:|
| P | let | 04-estado:15 | 44 | 2718 |
| selectedMap | let | 04-estado:3 | 43 | 274 |
| ctx | const | 01-base:28 | 42 | 1418 |
| MP | let | 04-estado:20 | 37 | 794 |
| R | funcao | 13-render-personagens:2 | 32 | 1200 |
| T | let | 04-estado:15 | 32 | 196 |
| clamp | const | 01-base:4 | 31 | 196 |
| items | let | 04-estado:11 | 31 | 89 |
| blds | let | 04-estado:11 | 29 | 109 |
| beep | funcao | 02-audio:45 | 28 | 173 |
| sendEvt | funcao | 12-crafting-multiplayer:79 | 27 | 87 |
| toast | funcao | 11-pesca-update:1456 | 26 | 130 |
| WW | let | 03-dados:2 | 26 | 122 |
| WH | let | 03-dados:2 | 26 | 112 |
| rnd | const | 01-base:16 | 24 | 499 |
| remotePlayers | let | 04-estado:12 | 23 | 140 |
| trees | let | 04-estado:11 | 21 | 77 |
| state | let | 04-estado:2 | 20 | 143 |
| parts | let | 04-estado:11 | 20 | 86 |
| decorations | let | 04-estado:11 | 19 | 78 |
| zombies | let | 04-estado:11 | 19 | 76 |
| pointInLake | funcao | 05-geometria:165 | 19 | 61 |
| solidPoint | funcao | 05-geometria:415 | 19 | 39 |
| bldAt | funcao | 05-geometria:697 | 17 | 38 |
| ITEMS | const | 03-dados:186 | 16 | 90 |
| rocks | let | 04-estado:11 | 16 | 68 |
| aud | funcao | 02-audio:13 | 14 | 69 |
| campfires | let | 04-estado:11 | 14 | 44 |
| addItem | funcao | 04-estado:274 | 14 | 26 |
| onCityRoad | funcao | 08-cidade-vilas-marcos:18 | 14 | 26 |
| AC | let | 02-audio:2 | 13 | 420 |
| weather | let | 04-estado:6 | 13 | 97 |
| animals | let | 04-estado:11 | 13 | 51 |
| say | funcao | 11-pesca-update:1405 | 12 | 96 |
| volFor | funcao | 02-audio:35 | 12 | 42 |
| tents | let | 04-estado:11 | 12 | 24 |
| rint | const | 01-base:17 | 11 | 84 |
| dark | let | 04-estado:15 | 11 | 69 |
| rebuildSolidGrid | funcao | 05-geometria:464 | 11 | 41 |
| lakes | let | 04-estado:11 | 11 | 37 |
| atkHeld | let | 04-estado:17 | 11 | 22 |
| W | let | 01-base:49 | 10 | 98 |
| WT | const | 06-interiores-portas:24 | 10 | 93 |
| vehicles | let | 04-estado:11 | 10 | 58 |
| shake | let | 04-estado:15 | 10 | 47 |
| ORLA | let | 05-geometria:187 | 10 | 42 |
| wallBlocks | funcao | 05-geometria:600 | 10 | 39 |
| sprintHeld | let | 04-estado:17 | 10 | 18 |
| cityPaths | let | 08-cidade-vilas-marcos:6 | 10 | 18 |
| bldNear | funcao | 05-geometria:693 | 10 | 15 |
| $ | const | 01-base:2 | 9 | 195 |
| Z | let | 01-base:49 | 9 | 124 |
| H | let | 01-base:49 | 9 | 102 |
| joy | const | 04-estado:206 | 9 | 68 |
| myNetId | funcao | 12-crafting-multiplayer:1314 | 9 | 37 |
| DAY_SECONDS | const | 03-dados:8 | 9 | 35 |
| roads | let | 04-estado:11 | 9 | 35 |
| countInv | funcao | 04-estado:285 | 9 | 34 |
| FURN | const | 06-interiores-portas:26 | 9 | 22 |
| cityDecor | let | 08-cidade-vilas-marcos:6 | 9 | 22 |

(144 no total, mostrando ate 60)

## Candidatas a esconder (so usadas dentro do proprio arquivo)

- **01-base** (14): makeLightSprite, mmC, dispH, UI_REF, UI_MAX, MQ_H, MQ_W, UIS, escalaBase, tecladoBase, uiClasses, applyUiScale, PERF_TIERS, _cl
- **02-audio** (28): muted, ambientSrc, rainNoise, ACT, _sndT, UI_SEM_TOQUE, stepNoise, ZVB, AVB, musicOn, musicGain, musicTimer, musicNext, musicStepN, musicVerb, MUSIC_BASE, MUSIC_STEP, MUSIC_CACHE, ksBuf, MUSIC_CHORDS, MUSIC_PATTERN, MUSIC_MELODY, musicPluck, musicSchedule, hushLevel, ...
- **03-dados** (12): pxRot, PXURL, PXCV, PXLIT, pxLight, FISH_TPL, fishGrid, FISH_POOL, WX_BASE, WX_IN, WX_OUT, SEED_POOL
- **04-estado** (6): MP_HOST_ALL, chatLog, chatUnread, chatTime, chatAddHistory, chatShowEmpty
- **05-geometria** (18): iceOf, ICE_VW, iceVehicles, RASO_PX, orlaHit, _PAVE, _SANDP, orlaPatterns, TERR, GRIP_T, GRIP_V, SPG_C, WG_C, WG, wallGrid, SOLID_GRID, wallBlockerAt, obbHitsCircle
- **06-interiores-portas** (18): ROOMFURN, BLD_ROOMS, ROOM_FLOOR, INTQ, DOOR_BREAK, doorHearable, doorSound, SLEEPERS, KEEPF, organizeFurn, bldSpawnPoint, roomSpawnPoint, MAP_MULT, lootFilter, SEED_BONUS, bonusSpot, FLASH_BONUS, SCRAP_BONUS
- **07-loot-mapa** (34): PING_LIFE, pingAdd, pingBadge, pingCandidate, pingCol, myColor, wpColor, mmMark, bmDiamond, wpUpdate, WP_COL, wpDist, wpPick, bigTimer, bigPrevState, bigMapTap, drawPingsMini, RG_CELL, RG_FRAC, RG_TREE_S, RG_ROCK_S, RG_BT, RG_BR, RG_SET_T, RG_SET_R, ...
- **08-cidade-vilas-marcos** (28): bldDims, bldDims0, bldSize, cityPickType, cityMargins, cityFillBlock, cityFillBlockOld, cityRubble, cityPark, cityPlaza, cityHouseFence, cityFree, bldSizeRural, ruralPickType, genTown, ruralCarFree, SLED_COLS, BUGGY_COLS, ATV_COLS, prints, tracks, LM_SIDE_D, LM_SIDE_S, chestLoot, lmCurse, ...
- **09-milharal-geracao** (37): CORNT, genField, YT, _stalkCache, worldFlavor, MM_K, buildMinimap, bigBase, BEAR_MAP, bearSpawn, ANIMAL_PREY, ANIMAL_MEAT, faunaRespawnTick, faunaRespawnOne, ANIMAL_HP, ANIMAL_ATK_SPD, ANIMAL_FLEE_SPD, ANIMAL_MID, BIRD_MAP, BIRD_FLOCK, birds, birdsReady, flockT, birdChirpT, birdSeq, ...
- **10-jogo-saves** (33): SAVE_KEY, SAVE_PREFIX, SAVE_VER, slotKey, autoSlot, packObj, canSave, saveWorldOk, saveDayScale, iceLoad, doorsLoad, normalizeLoadout, GUEST_SKIP, guestKey, guestForget, FRUIT_FOOD, eatLock, SEED_OF, seedGain, giveSeedFor, applyUse, consumeOne, chooseWeapon, dropWeaponFromArsenal, buildWeaponWheel, ...
- **11-pesca-update** (35): fishPop, reelHeld, rr, fishCastWait, fishPickSpecies, tryFish, fishStartReel, fishEnd, drawFishLine, autoSwitchMelee, meleeDmg, TEMP_MAP, coldWx, envTemp, tempTick, BURN_R, BURN_T, BURN_DPS, burnTick, updateP, updateZ, CHAINSAW_LEN, CHAINSAW_R, chainsawHit, CAM_FAR, ...
- **12-crafting-multiplayer** (46): craftLock, craft, STRUCT_EVT, LOCAL_GRACE, handleEvt, loadPeerJS, makeRoomCode, joinFormSync, joinErrMsg, lastRoomForget, hostRetryTimer, hostOpenPeer, hostSignalRetry, RECONN_MAX_MS, showReconnectUI, updateReconnectUI, hideReconnectUI, mpReconnectFail, mpGuestReconnectAttempt, hostResumeGuest, guestResumed, hostBuildWorld, MAP_NOME, hostSync, hostBroadcastLobby, ...
- **13-render-personagens** (45): skinLook, snowOutfit, _shc, ZS_COMMON, ZSTYLE, ZEYE, HELD, meleeLeft, swingAngle, drawCarga, drawHeld, TWO_HAND, TURN_K, ZDIR, zombieDir, zombieParts, drawZombie, humanDraw, RSP, rockKind, rockSprite, TSP, treeSprite, treeShadow, treeShadow0, ...
- **15-missoes-ui-controles** (83): MS_GROUPS, msRng, MS, msDef, MS_REWARD_SKILL, MS_SKILL_N, msRewardOptions, MS_REWARD_LOCK, MS_REWARD_CAT, msRewardCard, msRewardIcon, msRewardQueue, msRewardTry, msRewardPick, ACH, ACH_MAPS, ACHD, achSave, achFila, achT, achAviso, achProximo, achCheck, achSet, achMeta, ...
- **29-sala-multiplayer** (2): LOB_COL, lobbyLeave
- **30-desempenho** (8): GC_SZ, GC_M, GC_MAX, GC, layerBlock, layerDraw, layerWarm, groundPaint
- **34-caminhos-naturais** (8): RC, RW_A, roadWarp, rmHash, rmN1, roadDense, roadStamp, RPAL
- **35-veiculo-agua** (2): VW_RGB, vehWaterStep
- **45-fantasma** (11): ghPose, ghOval, ghRows, ghVelada, ghTesoura, ghCostureira, ghMix, ghCinzenta, GH_DRAW, ghSprite, drawGhostAt
- **47-fantasma-mecanica** (47): GH_COOLDOWN, GH_VOLTA, GH_DEMORA, GH_OLHAR, GH_VEL, GH_CONE, GH_FALHA, GH_APAGAO, GH_MARCA, ghMarcaMem, hauntOf, ghInRoom, ghEntre, ghCurva, GH_G, ghNavBuild, ghPonto, ghCel, ghCampo, ghDescida, ghReta, ghLugar, ghBus, ghRuido, ghNota, ...
- **54-backup** (8): BK_KEY, BK_MAX_VALOR, BK_MAX_TOTAL, backupChaves, backupMontar, backupLer, backupAplicar, backupNome
- **56-fogo** (1): fogoLingua
- **57-sons-vivos** (48): svTom, ZATK, svMotosserra, svGole, svEncherGarrafa, ATV_RPM_IDLE, ATV_RPM_PEAK, motorATV, motorATVStart, motorATVStop, BUGGY_RPM_IDLE, BUGGY_RPM_PEAK, motorBuggy, motorBuggyStart, motorBuggyStop, SLED_RPM_IDLE, SLED_RPM_PEAK, SLED_GANHO, motorSled, motorSledStart, motorSledStop, CAR_RPM_IDLE, CAR_RPM_PEAK, CAR_GANHO, motorCar, ...
- **58-radio** (35): RADIO_FAIXAS, RADIO_KEY, RAD, radSalvar, radEl, radOrdem, radPos, radDentro, radPausaJogo, radErros, radTimer, radSemSinal, radVeiculo, radPopupTimer, radPopupOculto, RAD_POPUP_TEMPO, radTem, radEl$, radTocando, radEmbaralhar, radFaixa, radOrdemValida, radGuardar, RADIO_GANHO, radVolume, ...
- **59-voz** (38): VOZ_KEY, VOZ_MODOS, VOZ_PASSO, VOZ_ABRE, VOZ_FOLGA, VOZ_SEGURA, VOZ_TOQUE, vozDetector, vozDetectar, vozNivelDb, vozStream, vozEnvio, vozCopia, vozFonte, vozAnalise, vozBuf, vozDet, vozTimer, vozPedindo, vozGeracao, vozSuportado, vozTestando, vozPrecisa, vozGravar, vozAvisar, ...
- **62-pracas** (1): cityPlazas
- **63-sons-carinho** (4): PET_SOM_B64, PET_SOM_BUF, petSomCarregando, carregarPetSons
- **67-sons-lua** (5): LUA_SOM_B64, LUA_SOM_BUF, luaSomCarregando, carregarLuaSons, luaSomReserva

## Possivelmente mortas (revisar antes de apagar: podem ser chamadas por onclick no HTML ou pelos testes)

- `updateCreatureVoices` (funcao, 02-audio:470)
- `drawAurora` (funcao, 08-cidade-vilas-marcos:737)
- `vozAberto` (const, 59-voz:46)
- `vozFaixa` (const, 59-voz:47)
