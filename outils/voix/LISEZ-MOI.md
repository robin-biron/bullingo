# Fabriquer les voix (avancé)

Utile seulement si tu ajoutes des mots ou des phrases aux cours. Sinon, les voix déjà prêtes suffisent.

1. `pip install sherpa-onnx onnxruntime phonemizer espeakng-loader soundfile soxr pythaitts`
2. Télécharge dans `modeles/`, depuis [les modèles de sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) :
   `sherpa-onnx-supertonic-3-tts-int8-2026-05-11`, `vits-piper-sv_SE-nst-medium`, `vits-piper-it_IT-paola-medium`, `vits-piper-tr_TR-fahrettin-medium`.
3. Ajoute les nouveaux textes dans `textes.json`, puis lance `python3 fabrique.py voix2`. Compte plusieurs heures pour tout refaire.
4. Réunis les paquets et découpe l'archive : `tar -C voix2 -cf voix-2.tar . && split -b 45m -d -a 1 voix-2.tar voix-2.tar.`
   Envoie les morceaux dans une nouvelle branche vide `voix-2` (`git switch --orphan voix-2`), puis indique dans `voix.json` leur adresse
   (avec le numéro du commit, jamais le nom de la branche), le nombre de morceaux, l'empreinte de `voix-2.tar` (`sha256sum`) et le nombre de paquets.

Ne remplace jamais une archive existante : les anciennes versions en ont besoin pour le retour arrière.
