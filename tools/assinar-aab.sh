#!/usr/bin/env bash
# Assina o AAB (pacote para a Play Store) com a chave fixa do Bit Survival, que passa a ser a chave de UPLOAD no Play Console.
# Usado pelo build.yml. A chave vem dos segredos do repositorio em CHAVE_B64 (arquivo PKCS12 em base64) e CHAVE_SENHA.
# Diferente do APK, o AAB NUNCA e assinado com chave temporaria: sem os segredos nada e assinado e o script avisa (saida "assinado=nao").
# A senha nunca vai na linha de comando (jarsigner le de uma variavel de ambiente).
# Uso: bash tools/assinar-aab.sh caminho/app-release.aab
set -euo pipefail
AAB=$1
RAIZ=$(cd "$(dirname "$0")/.." && pwd)
ESPERADA_ARQ=${ASSINATURA_SHA256:-$RAIZ/android/assinatura.sha256}
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
erro() { echo "::error::$1"; exit 1; }
saida() { echo "assinado=$1" >> "${GITHUB_OUTPUT:-/dev/null}"; }

[ -f "$AAB" ] || erro "AAB nao encontrado: $AAB"
if [ -z "${CHAVE_B64:-}" ] || [ -z "${CHAVE_SENHA:-}" ]; then
  if [ -n "${CHAVE_B64:-}${CHAVE_SENHA:-}" ]; then
    erro "So um dos segredos esta cadastrado: precisa de ANDROID_KEYSTORE_BASE64 e ANDROID_KEYSTORE_PASSWORD"
  fi
  echo "::warning::Segredos da chave nao cadastrados: o AAB NAO foi assinado e nao serve para enviar a Play Store"
  saida nao
  exit 0
fi

printf %s "$CHAVE_B64" | tr -d '[:space:]' | base64 -d > "$TMP/chave.p12" || erro "ANDROID_KEYSTORE_BASE64 nao e um base64 valido: copie o valor inteiro de novo"
export CHAVE_SENHA
jarsigner -keystore "$TMP/chave.p12" -storetype PKCS12 -storepass:env CHAVE_SENHA \
  -sigalg SHA256withRSA -digestalg SHA-256 "$AAB" bitsurvival > "$TMP/jarsigner.txt" 2>&1 \
  || { cat "$TMP/jarsigner.txt"; erro "Nao foi possivel assinar o AAB: confira os dois segredos"; }

jarsigner -verify "$AAB" > "$TMP/verificar.txt" 2>&1 || { cat "$TMP/verificar.txt"; erro "O AAB assinado nao passou na verificacao"; }
grep -q "jar verified" "$TMP/verificar.txt" || { cat "$TMP/verificar.txt"; erro "O AAB assinado nao passou na verificacao"; }
DIGITAL=$(keytool -printcert -jarfile "$AAB" | grep -m1 "SHA256:" | awk '{print $2}' | tr -d ':[:space:]' | tr 'A-F' 'a-f')
ESPERADA=$(tr -d ':[:space:]' < "$ESPERADA_ARQ" | tr 'A-F' 'a-f')
echo "Certificado do AAB, SHA-256: $DIGITAL"
[ -n "$DIGITAL" ] && [ "$DIGITAL" = "$ESPERADA" ] || erro "A chave que assinou o AAB nao e a do jogo ($ESPERADA_ARQ)"
saida sim
