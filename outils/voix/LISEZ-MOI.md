# Fabriquer les voix (avancé)

Utile seulement si tu ajoutes des mots ou des phrases aux cours. Sinon, les voix déjà prêtes suffisent.

1. `pip install sherpa-onnx onnxruntime phonemizer espeakng-loader soundfile soxr pythaitts`
2. Télécharge dans `modeles/`, depuis [les modèles de sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models) :
   `sherpa-onnx-supertonic-3-tts-int8-2026-05-11`, `vits-piper-sv_SE-nst-medium`, `vits-piper-it_IT-paola-medium`, `vits-piper-tr_TR-fahrettin-medium`.
3. Ajoute les nouveaux textes dans `textes.json`, puis lance `python3 fabrique.py voix2`. Compte plusieurs heures pour tout refaire.
4. Réunis les paquets : `tar -C voix2 -cf bullingo-voix-2.tar .`, dépose l'archive dans une nouvelle release GitHub `voix-2`,
   puis indique son adresse, son empreinte (`sha256sum`) et le nombre de paquets dans `voix.json`.

Ne remplace jamais une archive existante : les anciennes versions en ont besoin pour le retour arrière.
