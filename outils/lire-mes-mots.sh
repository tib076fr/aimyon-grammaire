#!/usr/bin/env bash
# Lit la liste « Mes mots » de l'utilisateur (lecture seule), pour que Claude
# ajoute les définitions manquantes dans data-mes-mots.js.
# Le jeton n'est pas ici : le proxy de l'environnement Claude l'ajoute dans
# l'en-tête x-claude-token (secret réseau de l'environnement « aimyon-grammaire »).
# Voir outils/sql/acces-claude.sql.
set -euo pipefail
curl -sS --fail-with-body -X POST "https://frbqermnwxpobgpfnkds.supabase.co/rest/v1/rpc/mots_pour_claude" \
  -H "apikey: sb_publishable_h_CUYmqQttV7qe6D8KM-jQ_7ElPER3L" \
  -H "Content-Type: application/json" \
  -d '{}'
echo
