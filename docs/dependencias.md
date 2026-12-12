# Dependencias entre os arquivos js/

Gerado por `node tools/dependencias.js`. So leitura: nada do jogo e alterado.

## Resumo por arquivo

"Expostas e usadas fora" = globais que outros arquivos usam. "So internas" = globais usadas apenas dentro do proprio arquivo (podem ser escondidas). "Possivelmente mortas" = definidas e nunca usadas (ou usadas uma vez so, na propria definicao).

| Arquivo | Globais | Usadas fora | So internas | Possivelmente mortas | Depende de (arquivos) | Usado por (arquivos) |
|---|---:|---:|---:|---:|---:|---:|
| 01-base | 59 | 47 | 12 | 0 | 0 | 47 |
| 02-audio | 75 | 45 | 29 | 1 | 7 | 33 |
| 03-dados | 60 | 47 | 13 | 0 | 2 | 30 |
| 04-estado | 90 | 84 | 6 | 0 | 7 | 50 |
| 05-geometria | 63 | 45 | 18 | 0 | 11 | 26 |
| 06-interiores-portas | 42 | 27 | 15 | 0 | 8 | 10 |
| 07-loot-mapa | 68 | 34 | 34 | 0 | 13 | 15 |
| 08-cidade-vilas-marcos | 54 | 26 | 27 | 1 | 12 | 21 |
| 09-milharal-geracao | 73 | 41 | 32 | 0 | 14 | 12 |
| 10-jogo-saves | 120 | 87 | 33 | 0 | 16 | 21 |
| 11-pesca-update | 49 | 14 | 35 | 0 | 17 | 22 |
| 12-crafting-multiplayer | 76 | 29 | 47 | 0 | 15 | 24 |
| 13-render-personagens | 98 | 54 | 44 | 0 | 14 | 31 |
| 14-arquitetura-luz-ambiente | 0 | 0 | 0 | 0 | 18 | 0 |
| 15-missoes-ui-controles | 89 | 22 | 67 | 0 | 11 | 17 |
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
| 26-clima-acabamento | 8 | 8 | 0 | 0 | 6 | 8 |
| 27-variedade-decoracao | 0 | 0 | 0 | 0 | 1 | 0 |
| 28-modo-desktop | 0 | 0 | 0 | 0 | 7 | 0 |
| 29-sala-multiplayer | 4 | 2 | 2 | 0 | 6 | 2 |
| 30-desempenho | 11 | 3 | 8 | 0 | 4 | 2 |
| 31-rastro-sangue | 0 | 0 | 0 | 0 | 4 | 0 |
| 32-passageiro | 0 | 0 | 0 | 0 | 8 | 0 |
| 33-dano-visual | 0 | 0 | 0 | 0 | 5 | 0 |
| 34-caminhos-naturais | 16 | 7 | 9 | 0 | 2 | 4 |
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
| 47-fantasma-mecanica | 54 | 5 | 49 | 0 | 9 | 5 |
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

## Matriz: quantos usos cada arquivo (linha) faz de globais de outro (coluna)

| de \ para | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 | 41 | 42 | 43 | 44 | 45 | 46 | 47 | 48 | 49 | 50 | 51 | 52 | 53 | 54 | 55 | 56 | 57 | 58 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 01-base | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 02-audio | 28 | . | 3 | 40 | 4 |  |  | 2 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  |
| 03-dados | 2 |  | . | 34 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 04-estado | 25 | 1 | 3 | . |  |  | 1 |  |  | 3 |  | 3 |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 05-geometria | 123 | 11 | 29 | 165 | . | 6 |  | 7 | 11 |  | 4 | 1 | 11 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 06-interiores-portas | 42 | 11 | 7 | 36 | 1 | . |  |  |  |  |  | 1 | 30 |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 07-loot-mapa | 135 | 3 | 30 | 139 | 3 | 9 | . | 14 | 22 | 2 | 5 | 4 | 5 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 08-cidade-vilas-marcos | 136 | 3 | 20 | 143 | 23 |  | 3 | . | 5 |  | 3 | 3 | 27 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 09-milharal-geracao | 213 | 11 | 87 | 298 | 42 |  | 1 | 43 | . | 2 | 3 | 8 | 125 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 10-jogo-saves | 87 | 51 | 62 | 742 | 19 | 3 | 12 | 9 | 10 | . | 81 | 24 | 10 |  | 18 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 5 | 2 |
| 11-pesca-update | 276 | 40 | 89 | 940 | 65 | 2 | 3 | 5 | 24 | 67 | . | 14 | 13 |  | 5 |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  | 2 | 6 |  |
| 12-crafting-multiplayer | 59 | 30 | 33 | 722 | 9 | 1 | 11 | 7 | 13 | 48 | 33 | . | 9 |  | 10 |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 7 |  |  |  |  |  |  |  |  |  |  |  |
| 13-render-personagens | 256 | 25 | 24 | 215 | 10 | 21 | 2 |  |  | 2 | 7 | 2 | . |  | 1 |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  | 1 |  |  |
| 14-arquitetura-luz-ambiente | 700 | 13 | 28 | 336 | 20 |  | 10 | 10 | 24 | 8 | 6 | 1 | 145 | . |  |  |  |  |  |  |  |  |  |  |  | 5 |  |  |  | 2 |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  | 2 |  | 1 |  |  |  |  |  |  |  |  | 2 |  |  |
| 15-missoes-ui-controles | 185 | 62 | 21 | 260 |  |  | 17 |  |  | 68 | 10 | 24 | 6 |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |
| 16-orientacao | 2 |  |  | 5 |  |  |  |  |  |  |  |  |  |  | 2 | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 17-arte-menu |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 18-plantacao | 47 | 6 | 23 | 77 | 16 |  |  | 13 | 1 | 1 | 7 | 3 | 147 |  | 1 |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 19-cerca | 44 | 17 | 3 | 126 | 12 |  |  | 4 |  | 5 | 6 | 7 | 35 |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 20-piso-telhado | 42 | 3 | 6 | 37 | 6 |  |  | 1 |  |  | 2 | 2 | 30 |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 21-frutiferas | 17 | 1 | 7 | 25 | 2 |  |  |  |  |  | 2 | 3 | 13 |  | 1 |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 22-bau | 21 | 14 | 11 | 80 | 12 |  |  | 1 |  | 3 | 9 | 6 |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 23-poco | 11 | 3 | 4 | 48 | 13 |  |  | 2 |  | 1 | 6 | 2 |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| 24-tronco | 16 | 5 | 4 | 100 | 15 |  |  | 1 |  | 1 | 6 | 2 |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 25-icones-acoes |  |  | 21 |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 26-clima-acabamento | 33 |  | 11 | 38 | 4 |  |  | 3 |  |  |  |  | 14 |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 27-variedade-decoracao | 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 28-modo-desktop | 50 | 2 |  | 41 |  |  | 2 |  |  | 7 | 2 |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 29-sala-multiplayer | 15 | 5 |  | 38 |  |  | 1 |  |  |  |  | 10 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 30-desempenho | 4 |  | 14 | 3 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 31-rastro-sangue | 7 |  |  | 17 | 5 |  |  |  |  |  |  |  | 13 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 32-passageiro | 8 | 4 |  | 40 |  |  | 1 |  |  | 4 | 5 | 7 | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 33-dano-visual | 1 |  |  | 5 |  |  |  | 1 |  |  |  | 1 | 19 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 34-caminhos-naturais |  |  | 4 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 35-veiculo-agua | 24 |  |  | 7 | 6 |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 36-posto-vigia | 44 | 3 | 2 | 76 | 5 |  | 1 |  | 9 | 3 | 2 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 37-interiores-lojas | 7 |  | 2 | 9 |  | 98 |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 38-interiores-casas | 6 |  |  | 9 |  | 20 |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 39-interiores-genericos |  |  |  | 1 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 40-gore | 32 |  | 2 | 12 | 8 |  |  |  | 6 |  |  |  | 13 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 41-gore-final | 17 | 19 |  | 29 | 3 |  |  |  | 3 |  |  |  | 9 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 42-posicionar | 38 | 5 | 2 | 76 | 10 |  | 1 | 1 |  | 4 | 5 | 6 | 2 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 43-novidades |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 44-versao |  |  |  | 3 |  |  |  |  |  |  | 1 | 1 |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 45-fantasma | 23 |  |  | 6 |  |  |  |  |  |  |  |  | 172 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  | 9 |  |  |  |  |  |  |  |  |  |  |  |
| 46-fantasma-susto | 2 | 15 |  | 21 |  |  | 2 |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |
| 47-fantasma-mecanica | 37 | 26 |  | 101 | 3 | 5 |  |  |  | 2 |  |  | 14 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 6 |  | . |  |  |  |  |  |  |  |  |  |  |  |
| 48-progressao |  | 1 | 13 | 40 |  |  |  |  |  | 3 | 2 | 1 |  |  | 5 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |
| 49-veiculo-34 | 13 |  |  | 2 |  |  |  | 4 |  |  |  |  | 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |
| 50-objetos-34 | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |
| 51-moveis-34 | 10 |  |  | 9 |  |  |  |  |  |  |  |  | 9 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |
| 52-cidade-lotes | 33 |  |  | 14 |  |  |  | 14 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |
| 53-animais-34 | 15 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |
| 54-backup | 5 | 2 |  | 3 |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |
| 55-privacidade |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |
| 56-fogo | 19 |  |  | 2 |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |
| 57-sons-vivos |  | 203 |  | 22 | 4 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . | 1 |
| 58-radio |  | 5 | 7 | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 | . |

(colunas = os dois primeiros digitos do nome do arquivo)

## Globais usadas por 4 ou mais arquivos (o "miolo" compartilhado: mexer nelas e a parte arriscada)

| Nome | Tipo | Definida em | Usada em N arquivos | Usos |
|---|---|---|---:|---:|
| P | let | 04-estado:15 | 35 | 2364 |
| ctx | const | 01-base:28 | 31 | 1321 |
| selectedMap | let | 04-estado:3 | 31 | 255 |
| MP | let | 04-estado:20 | 29 | 723 |
| T | let | 04-estado:15 | 26 | 160 |
| R | funcao | 13-render-personagens:2 | 23 | 1131 |
| beep | funcao | 02-audio:45 | 23 | 143 |
| rnd | const | 01-base:16 | 22 | 451 |
| toast | funcao | 11-pesca-update:1408 | 22 | 107 |
| clamp | const | 01-base:4 | 21 | 142 |
| sendEvt | funcao | 12-crafting-multiplayer:79 | 21 | 66 |
| WW | let | 03-dados:2 | 20 | 108 |
| WH | let | 03-dados:2 | 20 | 97 |
| parts | let | 04-estado:11 | 19 | 75 |
| items | let | 04-estado:11 | 19 | 73 |
| state | let | 04-estado:2 | 18 | 129 |
| blds | let | 04-estado:11 | 18 | 73 |
| remotePlayers | let | 04-estado:12 | 17 | 116 |
| pointInLake | funcao | 05-geometria:147 | 17 | 56 |
| zombies | let | 04-estado:11 | 16 | 65 |
| bldAt | funcao | 05-geometria:659 | 15 | 35 |
| solidPoint | funcao | 05-geometria:380 | 15 | 34 |
| trees | let | 04-estado:11 | 14 | 61 |
| weather | let | 04-estado:6 | 13 | 97 |
| ITEMS | const | 03-dados:182 | 13 | 79 |
| campfires | let | 04-estado:11 | 13 | 43 |
| animals | let | 04-estado:11 | 12 | 45 |
| onCityRoad | funcao | 08-cidade-vilas-marcos:9 | 12 | 24 |
| say | funcao | 11-pesca-update:1357 | 11 | 95 |
| rint | const | 01-base:17 | 11 | 77 |
| dark | let | 04-estado:15 | 11 | 68 |
| aud | funcao | 02-audio:13 | 11 | 62 |
| tents | let | 04-estado:11 | 11 | 23 |
| addItem | funcao | 04-estado:273 | 11 | 22 |
| W | let | 01-base:49 | 10 | 96 |
| rocks | let | 04-estado:11 | 10 | 56 |
| rebuildSolidGrid | funcao | 05-geometria:429 | 10 | 35 |
| atkHeld | let | 04-estado:17 | 10 | 21 |
| $ | const | 01-base:2 | 9 | 193 |
| Z | let | 01-base:49 | 9 | 133 |
| H | let | 01-base:49 | 9 | 100 |
| shake | let | 04-estado:15 | 9 | 48 |
| decorations | let | 04-estado:11 | 9 | 47 |
| ORLA | let | 05-geometria:159 | 9 | 39 |
| lakes | let | 04-estado:11 | 9 | 34 |
| sprintHeld | let | 04-estado:17 | 9 | 17 |
| track | funcao | 15-missoes-ui-controles:62 | 9 | 14 |
| AC | let | 02-audio:2 | 8 | 366 |
| CFG | const | 01-base:129 | 8 | 83 |
| joy | const | 04-estado:205 | 8 | 62 |
| volFor | funcao | 02-audio:35 | 8 | 38 |
| wallBlocks | funcao | 05-geometria:562 | 8 | 25 |
| vehKind | funcao | 08-cidade-vilas-marcos:450 | 8 | 24 |
| seeIn | funcao | 13-render-personagens:1885 | 8 | 20 |
| pushOut | funcao | 05-geometria:464 | 8 | 15 |
| removeInv | funcao | 04-estado:289 | 8 | 12 |
| vehicles | let | 04-estado:11 | 7 | 54 |
| KBM | let | 01-base:45 | 7 | 33 |
| DAY_SECONDS | const | 03-dados:8 | 7 | 30 |
| countInv | funcao | 04-estado:284 | 7 | 26 |

(122 no total, mostrando ate 60)

## Candidatas a esconder (so usadas dentro do proprio arquivo)

- **01-base** (12): makeLightSprite, mmC, dispH, UI_REF, UI_MAX, MQ_H, MQ_W, UIS, uiClasses, applyUiScale, PERF_TIERS, _cl
- **02-audio** (29): muted, ambientSrc, rainNoise, ACT, _sndT, UI_SEM_TOQUE, stepNoise, ZVB, AVB, musicWanted, musicOn, musicGain, musicTimer, musicNext, musicStepN, musicVerb, MUSIC_BASE, MUSIC_STEP, MUSIC_CACHE, ksBuf, MUSIC_CHORDS, MUSIC_PATTERN, MUSIC_MELODY, musicPluck, musicSchedule, ...
- **03-dados** (13): pxLines, pxRot, PXURL, PXCV, PXLIT, FISH_TPL, fishGrid, FISH_POOL, WX_BASE, WX_IN, WX_OUT, SEED_POOL, ZUNLOCK
- **04-estado** (6): MP_HOST_ALL, chatLog, chatUnread, chatTime, chatAddHistory, chatShowEmpty
- **05-geometria** (18): iceOf, ICE_VW, iceVehicles, orlaHit, _PAVE, _SANDP, orlaPatterns, TERR, GRIP_T, GRIP_V, SPG_C, spgSync, WG_C, WG, wallGrid, SOLID_GRID, wallBlockerAt, obbHitsCircle
- **06-interiores-portas** (15): ROOMFURN, BLD_ROOMS, ROOM_FLOOR, INTQ, DOOR_BREAK, doorHearable, doorSound, SLEEPERS, KEEPF, organizeFurn, bldSpawnPoint, roomSpawnPoint, SEED_BONUS, bonusSpot, FLASH_BONUS
- **07-loot-mapa** (34): PING_LIFE, pingAdd, pingBadge, pingCandidate, pingCol, myColor, wpColor, mmMark, bmDiamond, wpUpdate, WP_COL, wpDist, wpPick, bigTimer, bigPrevState, bigMapTap, drawPingsMini, RG_CELL, RG_FRAC, RG_TREE_S, RG_ROCK_S, RG_BT, RG_BR, RG_SET_T, RG_SET_R, ...
- **08-cidade-vilas-marcos** (27): bldDims, bldDims0, bldSize, cityPickType, cityBlocks, cityFillBlock, cityFillBlockOld, cityRubble, cityPark, cityPlaza, cityHouseFence, bldSizeRural, ruralPickType, genTown, ruralCarFree, SLED_COLS, BUGGY_COLS, ATV_COLS, prints, tracks, LM_SIDE_D, LM_SIDE_S, chestLoot, lmCurse, TRACK_W, ...
- **09-milharal-geracao** (32): CORNT, genField, YT, _stalkCache, worldFlavor, MM_K, buildMinimap, bigBase, ANIMAL_PREY, ANIMAL_HP, ANIMAL_ATK_SPD, ANIMAL_FLEE_SPD, ANIMAL_MID, BIRD_MAP, BIRD_FLOCK, birds, birdsReady, flockT, birdChirpT, birdSeq, BKEYS, BST, birdAnchors, birdOK, birdSound, ...
- **10-jogo-saves** (33): SAVE_KEY, SAVE_PREFIX, SAVE_VER, slotKey, autoSlot, packObj, canSave, saveWorldOk, saveDayScale, iceLoad, doorsLoad, normalizeLoadout, GUEST_SKIP, guestKey, guestForget, FRUIT_FOOD, eatLock, SEED_OF, seedGain, giveSeedFor, applyUse, consumeOne, chooseWeapon, dropWeaponFromArsenal, buildWeaponWheel, ...
- **11-pesca-update** (35): fishPop, reelHeld, rr, fishCastWait, fishPickSpecies, tryFish, fishStartReel, fishEnd, drawFishLine, autoSwitchMelee, meleeDmg, TEMP_MAP, coldWx, envTemp, tempTick, BURN_R, BURN_T, BURN_DPS, burnTick, updateP, updateZ, CHAINSAW_LEN, CHAINSAW_R, chainsawHit, CAM_FAR, ...
- **12-crafting-multiplayer** (47): craftLock, craft, STRUCT_EVT, LOCAL_GRACE, handleEvt, loadPeerJS, makeRoomCode, joinFormSync, joinErrMsg, lastRoomSet, lastRoomForget, hostRetryTimer, hostOpenPeer, hostSignalRetry, RECONN_MAX_MS, showReconnectUI, updateReconnectUI, hideReconnectUI, mpReconnectFail, mpGuestReconnectAttempt, hostResumeGuest, guestResumed, hostBuildWorld, MAP_NOME, hostSync, ...
- **13-render-personagens** (44): skinLook, snowOutfit, _shc, ZS_COMMON, ZSTYLE, ZEYE, meleeLeft, swingAngle, _heldCv, _heldG, _heldZ, drawHeld, TWO_HAND, TURN_K, humanDraw, RSP, rockKind, rockSprite, TSP, treeSprite, treeShadow, treeShadow0, TREE_ALTS, treeAlt, SNOWTOP, ...
- **15-missoes-ui-controles** (67): MS_GROUPS, msRng, MS, msDef, ACH, ACH_MAPS, ACHD, achSave, achCheck, achSet, achMeta, _statPx, _statPy, _statSaveT, fmtDur, renderStats, achTab, achRow, renderAch, renderHostWorlds, bindSlider, bindToggle, bindSliderResize, bindSeg, CFG_DEF, ...
- **29-sala-multiplayer** (2): LOB_COL, lobbyLeave
- **30-desempenho** (8): GC_SZ, GC_M, GC_MAX, GC, layerBlock, layerDraw, layerWarm, groundPaint
- **34-caminhos-naturais** (9): RC, RW_A, roadWarp, rmHash, rmNoise, rmN1, roadDense, roadStamp, RPAL
- **35-veiculo-agua** (2): VW_RGB, vehWaterStep
- **45-fantasma** (11): ghPose, ghOval, ghRows, ghVelada, ghTesoura, ghCostureira, ghMix, ghCinzenta, GH_DRAW, ghSprite, drawGhostAt
- **47-fantasma-mecanica** (49): GH_COOLDOWN, GH_VOLTA, GH_DEMORA, GH_OLHAR, GH_VEL, GH_CONE, GH_FALHA, GH_APAGAO, GH_MARCA, ghMarcaMem, hauntOf, ghInRoom, ghEntre, ghCurva, GH_G, ghNavBuild, ghPonto, ghCel, ghCampo, ghDescida, ghReta, ghLugar, ghBus, ghRuido, ghNota, ...
- **54-backup** (8): BK_KEY, BK_MAX_VALOR, BK_MAX_TOTAL, backupChaves, backupMontar, backupLer, backupAplicar, backupNome
- **56-fogo** (1): fogoLingua
- **57-sons-vivos** (48): svTom, ZATK, svMotosserra, svGole, svEncherGarrafa, ATV_RPM_IDLE, ATV_RPM_PEAK, motorATV, motorATVStart, motorATVStop, BUGGY_RPM_IDLE, BUGGY_RPM_PEAK, motorBuggy, motorBuggyStart, motorBuggyStop, SLED_RPM_IDLE, SLED_RPM_PEAK, SLED_GANHO, motorSled, motorSledStart, motorSledStop, CAR_RPM_IDLE, CAR_RPM_PEAK, CAR_GANHO, motorCar, ...
- **58-radio** (35): RADIO_FAIXAS, RADIO_KEY, RAD, radSalvar, radEl, radOrdem, radPos, radDentro, radPausaJogo, radErros, radTimer, radSemSinal, radVeiculo, radPopupTimer, radPopupOculto, RAD_POPUP_TEMPO, radTem, radEl$, radTocando, radEmbaralhar, radFaixa, radOrdemValida, radGuardar, RADIO_GANHO, radVolume, ...

## Possivelmente mortas (revisar antes de apagar: podem ser chamadas por onclick no HTML ou pelos testes)

- `updateCreatureVoices` (funcao, 02-audio:467)
- `drawAurora` (funcao, 08-cidade-vilas-marcos:690)
