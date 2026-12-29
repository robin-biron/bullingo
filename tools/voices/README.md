# Making the voices (advanced)

Only needed when you add words or sentences to the courses. Otherwise the ready-made voices are enough.

1. `pip install sherpa-onnx onnxruntime phonemizer espeakng-loader soundfile soxr pythaitts`
2. Download into `models/`, from [the sherpa-onnx models](https://github.com/k2-fsa/sherpa-onnx/releases/tag/tts-models):
   `sherpa-onnx-supertonic-3-tts-int8-2026-05-11`, `vits-piper-sv_SE-nst-medium`, `vits-piper-it_IT-paola-medium`, `vits-piper-tr_TR-fahrettin-medium`.
3. Add the new texts to `texts.json`, then run `python3 make_voices.py voix2`. Making everything again takes several hours.
4. Pack and split: `tar -C voix2 -cf voix-2.tar . && split -b 45m -d -a 1 voix-2.tar voix-2.tar.`
5. Push the chunks to a temporary empty branch (`git switch --orphan voices-2`), tag that commit `voix-2-sons`, then delete the branch.
6. In `voices.json`, set the address (with the commit number, never the branch or tag name), the number of chunks, the fingerprint of `voix-2.tar` (`sha256sum`) and the number of packs.

Never delete an old tag: older versions need it to roll back.
