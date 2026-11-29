# Dependencias entre os arquivos js/

Gerado por `node tools/dependencias.js`. So leitura: nada do jogo e alterado.

## Resumo por arquivo

"Expostas e usadas fora" = globais que outros arquivos usam. "So internas" = globais usadas apenas dentro do proprio arquivo (podem ser escondidas). "Possivelmente mortas" = definidas e nunca usadas (ou usadas uma vez so, na propria definicao).

| Arquivo | Globais | Usadas fora | So internas | Possivelmente mortas | Depende de (arquivos) | Usado por (arquivos) |
|---|---:|---:|---:|---:|---:|---:|
| 01-base | 57 | 45 | 12 | 0 | 0 | 35 |
| 02-audio | 71 | 33 | 37 | 1 | 6 | 22 |
| 03-dados | 60 | 46 | 14 | 0 | 2 | 26 |
| 04-estado | 90 | 84 | 6 | 0 | 7 | 35 |
| 05-geometria | 59 | 43 | 16 | 0 | 11 | 22 |
| 06-interiores-portas | 42 | 27 | 15 | 0 | 8 | 9 |
| 07-loot-mapa | 68 | 33 | 35 | 0 | 13 | 12 |
| 08-cidade-vilas-marcos | 48 | 23 | 24 | 1 | 12 | 20 |
| 09-milharal-geracao | 65 | 37 | 28 | 0 | 14 | 11 |
| 10-jogo-saves | 117 | 83 | 34 | 0 | 14 | 15 |
| 11-pesca-update | 48 | 14 | 34 | 0 | 14 | 18 |
| 12-crafting-multiplayer | 75 | 27 | 48 | 0 | 14 | 21 |
| 13-render-personagens | 119 | 57 | 62 | 0 | 14 | 23 |
| 14-arquitetura-luz-ambiente | 0 | 0 | 0 | 0 | 15 | 0 |
| 15-missoes-ui-controles | 88 | 19 | 69 | 0 | 10 | 13 |
| 16-orientacao | 0 | 0 | 0 | 0 | 3 | 0 |
| 17-arte-menu | 0 | 0 | 0 | 0 | 0 | 0 |
| 18-plantacao | 0 | 0 | 0 | 0 | 12 | 0 |
| 19-cerca | 0 | 0 | 0 | 0 | 10 | 0 |
| 20-piso-telhado | 0 | 0 | 0 | 0 | 9 | 0 |
| 21-frutiferas | 0 | 0 | 0 | 0 | 9 | 0 |
| 22-bau | 0 | 0 | 0 | 0 | 9 | 0 |
| 23-poco | 0 | 0 | 0 | 0 | 9 | 0 |
| 24-tronco | 0 | 0 | 0 | 0 | 9 | 0 |
| 25-icones-acoes | 0 | 0 | 0 | 0 | 2 | 0 |
| 26-clima-acabamento | 8 | 8 | 0 | 0 | 6 | 7 |
| 27-variedade-decoracao | 0 | 0 | 0 | 0 | 1 | 0 |
| 28-modo-desktop | 0 | 0 | 0 | 0 | 7 | 0 |
| 29-sala-multiplayer | 4 | 2 | 2 | 0 | 6 | 2 |
| 30-desempenho | 11 | 3 | 8 | 0 | 4 | 2 |
| 31-rastro-sangue | 0 | 0 | 0 | 0 | 4 | 0 |
| 32-passageiro | 0 | 0 | 0 | 0 | 9 | 0 |
| 33-dano-visual | 0 | 0 | 0 | 0 | 5 | 0 |
| 34-caminhos-naturais | 16 | 7 | 9 | 0 | 2 | 4 |
| 35-veiculo-agua | 8 | 4 | 4 | 0 | 5 | 1 |
| 36-posto-vigia | 0 | 0 | 0 | 0 | 4 | 0 |
| 37-interiores-lojas | 0 | 0 | 0 | 0 | 6 | 0 |
| 38-interiores-casas | 0 | 0 | 0 | 0 | 5 | 0 |
| 39-interiores-genericos | 0 | 0 | 0 | 0 | 2 | 0 |
| 40-gore | 0 | 0 | 0 | 0 | 6 | 0 |

## Matriz: quantos usos cada arquivo (linha) faz de globais de outro (coluna)

| de \ para | 01 | 02 | 03 | 04 | 05 | 06 | 07 | 08 | 09 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 01-base | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 02-audio | 25 | . | 3 | 40 | 4 |  |  | 2 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 03-dados | 2 |  | . | 32 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 04-estado | 25 | 1 | 3 | . |  |  | 1 |  |  | 3 |  | 3 |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 05-geometria | 118 | 11 | 28 | 160 | . | 6 |  | 6 | 9 |  | 4 | 1 | 11 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |
| 06-interiores-portas | 42 | 11 | 7 | 36 | 1 | . |  |  |  |  |  | 1 | 30 |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 07-loot-mapa | 135 | 3 | 30 | 139 | 3 | 9 | . | 14 | 22 | 2 | 5 | 4 | 5 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 08-cidade-vilas-marcos | 135 | 3 | 20 | 139 | 21 |  | 2 | . | 5 |  | 3 | 3 | 23 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |
| 09-milharal-geracao | 212 | 10 | 87 | 289 | 40 |  | 1 | 35 | . | 2 | 3 | 8 | 125 |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  | 4 |  |  |  |  |  |  |
| 10-jogo-saves | 85 | 51 | 60 | 709 | 18 | 3 | 12 | 7 | 7 | . | 87 | 23 | 10 |  | 17 |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 11-pesca-update | 280 | 41 | 88 | 923 | 63 | 2 | 3 | 5 | 20 | 66 | . | 14 | 16 |  | 5 |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 12-crafting-multiplayer | 65 | 37 | 32 | 751 | 12 | 1 | 11 | 5 | 11 | 48 | 40 | . | 18 |  | 11 |  |  |  |  |  |  |  |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |
| 13-render-personagens | 301 | 39 | 25 | 256 | 13 | 22 | 2 | 2 |  | 4 | 9 | 2 | . |  | 1 |  |  |  |  |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  | 4 |  |  |  |  |  |
| 14-arquitetura-luz-ambiente | 702 | 13 | 28 | 329 | 17 |  | 10 | 8 | 24 | 8 | 6 | 1 | 167 | . |  |  |  |  |  |  |  |  |  |  |  | 5 |  |  |  | 2 |  |  |  | 2 |  |  |  |  |  |  |
| 15-missoes-ui-controles | 181 | 62 | 21 | 255 |  |  | 17 |  |  | 68 | 10 | 24 | 6 |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |
| 16-orientacao | 2 |  |  | 5 |  |  |  |  |  |  |  |  |  |  | 2 | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 17-arte-menu |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 18-plantacao | 39 | 6 | 23 | 77 | 16 |  |  | 13 | 1 | 1 | 8 | 3 | 140 |  | 1 |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 19-cerca | 44 | 17 | 3 | 126 | 12 |  |  | 4 |  | 5 | 6 | 7 | 35 |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 20-piso-telhado | 42 | 3 | 6 | 37 | 6 |  |  | 1 |  |  | 2 | 2 | 30 |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 21-frutiferas | 17 | 1 | 7 | 25 | 2 |  |  |  |  |  | 2 | 3 | 13 |  | 1 |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 22-bau | 21 | 14 | 11 | 80 | 12 |  |  | 1 |  | 3 | 9 | 6 |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 23-poco | 20 | 4 | 4 | 51 | 14 |  |  | 2 |  | 1 | 6 | 2 |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 24-tronco | 19 | 5 | 4 | 100 | 15 |  |  | 1 |  | 1 | 6 | 2 |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 25-icones-acoes |  |  | 16 |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 26-clima-acabamento | 23 |  | 8 | 33 | 4 |  |  | 3 |  |  |  |  | 14 |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 27-variedade-decoracao | 6 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |  |
| 28-modo-desktop | 45 | 2 |  | 41 |  |  | 2 |  |  | 7 | 2 |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |  |
| 29-sala-multiplayer | 15 | 5 |  | 38 |  |  | 1 |  |  |  |  | 10 |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |  |
| 30-desempenho | 4 |  | 14 | 3 |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |  |
| 31-rastro-sangue | 7 |  |  | 17 | 5 |  |  |  |  |  |  |  | 13 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |  |
| 32-passageiro | 8 | 4 |  | 40 |  |  | 1 | 1 |  | 4 | 6 | 7 | 12 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |  |
| 33-dano-visual | 1 |  |  | 5 |  |  |  | 1 |  |  |  | 1 | 19 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |  |
| 34-caminhos-naturais |  |  | 4 | 1 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |  |
| 35-veiculo-agua | 23 |  |  | 7 | 6 |  |  | 1 |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |  |
| 36-posto-vigia | 47 |  |  | 49 | 5 |  |  |  | 9 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |  |  |  |
| 37-interiores-lojas | 7 |  | 2 | 9 |  | 97 |  |  |  |  |  |  | 4 |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |  |  |  |  |  |  |  |  |  | . |  |  |  |
| 38-interiores-casas | 5 |  |  | 5 |  | 14 |  |  |  |  |  |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |  |  |  |  |  |  |  |  |  |  | . |  |  |
| 39-interiores-genericos |  |  |  | 1 |  | 2 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |  |
| 40-gore | 23 |  | 2 | 12 | 7 |  |  |  | 4 |  |  |  | 9 |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | . |

(colunas = os dois primeiros digitos do nome do arquivo)

## Globais usadas por 4 ou mais arquivos (o "miolo" compartilhado: mexer nelas e a parte arriscada)

| Nome | Tipo | Definida em | Usada em N arquivos | Usos |
|---|---|---|---:|---:|
| selectedMap | let | 04-estado:3 | 27 | 240 |
| P | let | 04-estado:15 | 26 | 2126 |
| MP | let | 04-estado:20 | 25 | 725 |
| ctx | const | 01-base:28 | 22 | 1211 |
| rnd | const | 01-base:16 | 20 | 436 |
| beep | funcao | 02-audio:42 | 20 | 143 |
| clamp | const | 01-base:4 | 20 | 125 |
| T | let | 04-estado:15 | 19 | 142 |
| WW | let | 03-dados:2 | 19 | 107 |
| WH | let | 03-dados:2 | 19 | 96 |
| sendEvt | funcao | 12-crafting-multiplayer:114 | 19 | 64 |
| R | funcao | 13-render-personagens:2 | 18 | 1267 |
| toast | funcao | 11-pesca-update:1378 | 18 | 118 |
| parts | let | 04-estado:11 | 18 | 75 |
| items | let | 04-estado:11 | 18 | 69 |
| blds | let | 04-estado:11 | 17 | 64 |
| pointInLake | funcao | 05-geometria:147 | 15 | 54 |
| solidPoint | funcao | 05-geometria:361 | 15 | 35 |
| weather | let | 04-estado:6 | 13 | 91 |
| trees | let | 04-estado:11 | 13 | 57 |
| bldAt | funcao | 05-geometria:635 | 13 | 33 |
| remotePlayers | let | 04-estado:12 | 12 | 107 |
| zombies | let | 04-estado:11 | 12 | 60 |
| state | let | 04-estado:2 | 11 | 106 |
| ITEMS | const | 03-dados:182 | 11 | 70 |
| dark | let | 04-estado:15 | 11 | 68 |
| campfires | let | 04-estado:11 | 11 | 41 |
| onCityRoad | funcao | 08-cidade-vilas-marcos:9 | 11 | 23 |
| say | funcao | 11-pesca-update:1327 | 10 | 92 |
| animals | let | 04-estado:11 | 10 | 40 |
| tents | let | 04-estado:11 | 10 | 23 |
| rint | const | 01-base:17 | 9 | 70 |
| rocks | let | 04-estado:11 | 9 | 52 |
| ORLA | let | 05-geometria:159 | 9 | 38 |
| rebuildSolidGrid | funcao | 05-geometria:409 | 9 | 35 |
| lakes | let | 04-estado:11 | 9 | 32 |
| addItem | funcao | 04-estado:272 | 9 | 20 |
| vehKind | funcao | 08-cidade-vilas-marcos:355 | 9 | 17 |
| $ | const | 01-base:2 | 8 | 188 |
| H | let | 01-base:49 | 8 | 104 |
| W | let | 01-base:49 | 8 | 99 |
| decorations | let | 04-estado:11 | 8 | 42 |
| pick | const | 01-base:18 | 8 | 23 |
| atkHeld | let | 04-estado:17 | 8 | 18 |
| sprintHeld | let | 04-estado:17 | 8 | 16 |
| track | funcao | 15-missoes-ui-controles:60 | 8 | 13 |
| Z | let | 01-base:49 | 7 | 129 |
| CFG | const | 01-base:129 | 7 | 78 |
| joy | const | 04-estado:204 | 7 | 58 |
| aud | funcao | 02-audio:11 | 7 | 55 |
| vehicles | let | 04-estado:11 | 7 | 52 |
| shake | let | 04-estado:15 | 7 | 39 |
| KBM | let | 01-base:45 | 7 | 32 |
| DAY_SECONDS | const | 03-dados:8 | 7 | 30 |
| day | let | 04-estado:15 | 7 | 26 |
| countInv | funcao | 04-estado:283 | 7 | 24 |
| pushOut | funcao | 05-geometria:440 | 7 | 14 |
| removeInv | funcao | 04-estado:288 | 7 | 11 |
| plane | let | 04-estado:14 | 6 | 62 |
| roads | let | 04-estado:11 | 6 | 29 |

(104 no total, mostrando ate 60)

## Candidatas a esconder (so usadas dentro do proprio arquivo)

- **01-base** (12): makeLightSprite, mmC, dispH, UI_REF, UI_MAX, MQ_H, MQ_W, UIS, uiClasses, applyUiScale, PERF_TIERS, _cl
- **02-audio** (37): muted, gAtk, ambientSrc, ambientGain, rainNoise, ACT, sndBusy, _sndT, sndThrottle, UI_SEM_TOQUE, stepNoise, VOICE_BOOST, voice, ZVB, creatureGain, AVB, musicWanted, musicOn, musicGain, musicTimer, musicNext, musicStepN, musicVerb, MUSIC_BASE, MUSIC_STEP, ...
- **03-dados** (14): pxLines, pxRot, PXURL, PXCV, PXLIT, hydratePx, FISH_TPL, fishGrid, FISH_POOL, WX_BASE, WX_IN, WX_OUT, SEED_POOL, ZUNLOCK
- **04-estado** (6): MP_HOST_ALL, chatLog, chatUnread, chatTime, chatAddHistory, chatShowEmpty
- **05-geometria** (16): iceOf, ICE_VW, iceVehicles, orlaHit, _PAVE, _SANDP, orlaPatterns, TERR, SPG_C, spgSync, WG_C, WG, wallGrid, SOLID_GRID, wallBlockerAt, obbHitsCircle
- **06-interiores-portas** (15): ROOMFURN, BLD_ROOMS, ROOM_FLOOR, INTQ, DOOR_BREAK, doorHearable, doorSound, SLEEPERS, KEEPF, organizeFurn, bldSpawnPoint, roomSpawnPoint, SEED_BONUS, bonusSpot, FLASH_BONUS
- **07-loot-mapa** (35): LOOT_RESPAWN, PING_LIFE, pingAdd, pingBadge, pingCandidate, pingCol, myColor, wpColor, mmMark, bmDiamond, wpUpdate, WP_COL, wpDist, wpPick, bigTimer, bigPrevState, bigMapTap, drawPingsMini, RG_CELL, RG_FRAC, RG_TREE_S, RG_ROCK_S, RG_BT, RG_BR, RG_SET_T, ...
- **08-cidade-vilas-marcos** (24): bldDims, bldDims0, bldSize, cityPickType, cityFillBlock, cityRubble, cityPark, cityHouseFence, bldSizeRural, ruralPickType, genTown, ruralCarFree, SLED_COLS, BUGGY_COLS, ATV_COLS, prints, tracks, LM_SIDE_D, LM_SIDE_S, chestLoot, lmCurse, TRACK_W, updateTracks, drawTracks
- **09-milharal-geracao** (28): CORNT, genField, YT, _stalkCache, worldFlavor, MM_K, buildMinimap, bigBase, ANIMAL_PREY, BIRD_MAP, BIRD_FLOCK, birds, birdsReady, flockT, birdChirpT, birdSeq, BKEYS, BST, birdAnchors, birdOK, birdSound, newBird, initBirds, birdTakeoff, updateBirdsGuest, ...
- **10-jogo-saves** (34): SAVE_KEY, SAVE_PREFIX, SAVE_VER, slotKey, autoSlot, packObj, canSave, saveWorldOk, saveDayScale, iceLoad, doorsLoad, normalizeLoadout, GUEST_SKIP, guestKey, guestForget, FRUIT_FOOD, eatLock, SEED_OF, seedGain, giveSeedFor, applyUse, consumeOne, putAwayHold, closeTool, chooseWeapon, ...
- **11-pesca-update** (34): fishPop, reelHeld, rr, fishCastWait, fishPickSpecies, tryFish, fishStartReel, fishEnd, drawFishLine, autoSwitchMelee, meleeDmg, TEMP_MAP, envTemp, tempTick, BURN_R, BURN_T, BURN_DPS, burnTick, updateP, updateZ, CHAINSAW_LEN, CHAINSAW_R, chainsawHit, CAM_FAR, camSpeedZoom, ...
- **12-crafting-multiplayer** (48): canCraft, craft, STRUCT_EVT, LOCAL_GRACE, handleEvt, loadPeerJS, makeRoomCode, joinFormSync, joinErrMsg, lastRoomSet, lastRoomForget, hostRetryTimer, hostOpenPeer, hostSignalRetry, RECONN_MAX_MS, showReconnectUI, updateReconnectUI, hideReconnectUI, mpReconnectFail, mpGuestReconnectAttempt, hostResumeGuest, guestResumed, hostBuildWorld, MAP_NOME, hostSync, ...
- **13-render-personagens** (62): skinLook, snowOutfit, _shc, ZS_COMMON, ZSTYLE, ZEYE, humanBody, meleeLeft, swingAngle, _heldCv, _heldG, _heldZ, drawHeld, armLine, TWO_HAND, TURN_K, humanDraw, RSP, rockKind, rockSprite, TSP, treeSprite, treeShadow, treeShadow0, TREE_ALTS, ...
- **15-missoes-ui-controles** (69): MS_GROUPS, MS_DEF, msRng, MS, msDef, msRender, ACH, ACH_MAPS, ACHD, achSave, achChime, achCheck, achSet, achMeta, _statPx, _statPy, _statSaveT, fmtDur, renderStats, achTab, achRow, renderAch, renderHostWorlds, bindSlider, bindToggle, ...
- **29-sala-multiplayer** (2): LOB_COL, lobbyLeave
- **30-desempenho** (8): GC_SZ, GC_M, GC_MAX, GC, layerBlock, layerDraw, layerWarm, groundPaint
- **34-caminhos-naturais** (9): RC, RW_A, roadWarp, rmHash, rmNoise, rmN1, roadDense, roadStamp, RPAL
- **35-veiculo-agua** (4): VW_RGB, vehWaterStep, VW_MASK, vehWaterMask

## Possivelmente mortas (revisar antes de apagar: podem ser chamadas por onclick no HTML ou pelos testes)

- `updateCreatureVoices` (funcao, 02-audio:434)
- `drawAurora` (funcao, 08-cidade-vilas-marcos:590)
